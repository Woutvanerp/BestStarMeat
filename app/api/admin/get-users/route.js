import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function GET(request) {
  try {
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
        { error: 'Alleen admins kunnen gebruikers bekijken' },
        { status: 403 }
      )
    }

    // Get all users with their profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, role')

    if (profilesError) {
      return NextResponse.json(
        { error: 'Fout bij ophalen gebruikers: ' + profilesError.message },
        { status: 500 }
      )
    }

    // Get user emails from auth (using service role)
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

    // Get all users from auth
    const { data: { users }, error: usersError } = await supabaseAdmin.auth.admin.listUsers()

    if (usersError) {
      return NextResponse.json(
        { error: 'Fout bij ophalen gebruikers: ' + usersError.message },
        { status: 500 }
      )
    }

    // Combine profiles with user emails
    const usersWithRoles = profiles.map((profile) => {
      const authUser = users.users.find((u) => u.id === profile.id)
      return {
        id: profile.id,
        email: authUser?.email || 'Onbekend',
        role: profile.role,
      }
    })

    return NextResponse.json({
      success: true,
      users: usersWithRoles,
    })
  } catch (error) {
    console.error('Error getting users:', error)
    return NextResponse.json(
      { error: 'Interne serverfout' },
      { status: 500 }
    )
  }
}

