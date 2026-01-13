import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { email, password, role } = await request.json()

    // Validate input
    if (!email || !password || !role) {
      return NextResponse.json(
        { error: 'Email, password, en rol zijn verplicht' },
        { status: 400 }
      )
    }

    if (!['planner', 'viewer'].includes(role)) {
      return NextResponse.json(
        { error: 'Ongeldige rol. Gebruik "planner" of "viewer"' },
        { status: 400 }
      )
    }

    // Get the current user from the request
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Geen autorisatie token' },
        { status: 401 }
      )
    }

    // Create regular supabase client to verify admin
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    })

    // Verify the requesting user is admin
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Niet geautoriseerd' },
        { status: 401 }
      )
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profileError || profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Alleen admins kunnen gebruikers aanmaken' },
        { status: 403 }
      )
    }

    // Create user using service role key
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseServiceRoleKey) {
      return NextResponse.json(
        { error: 'Service role key niet geconfigureerd' },
        { status: 500 }
      )
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Create auth user
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (createError) {
      return NextResponse.json(
        { error: createError.message || 'Fout bij aanmaken gebruiker' },
        { status: 400 }
      )
    }

    // Create profile with role
    const { error: profileCreateError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: newUser.user.id,
        role: role,
      })

    if (profileCreateError) {
      // If profile creation fails, try to delete the auth user
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id)
      return NextResponse.json(
        { error: 'Fout bij aanmaken profiel: ' + profileCreateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Gebruiker succesvol aangemaakt',
      user: {
        id: newUser.user.id,
        email: newUser.user.email,
        role: role,
      },
    })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json(
      { error: 'Interne serverfout' },
      { status: 500 }
    )
  }
}

