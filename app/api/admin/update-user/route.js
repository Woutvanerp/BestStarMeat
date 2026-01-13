import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { userId, role } = await request.json()

    // Validate input
    if (!userId || !role) {
      return NextResponse.json(
        { error: 'User ID en rol zijn verplicht' },
        { status: 400 }
      )
    }

    if (!['planner', 'viewer', 'admin'].includes(role)) {
      return NextResponse.json(
        { error: 'Ongeldige rol. Gebruik "planner", "viewer" of "admin"' },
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
        { error: 'Alleen admins kunnen gebruikersrollen wijzigen' },
        { status: 403 }
      )
    }

    // Prevent admin from changing their own role
    if (userId === user.id && role !== 'admin') {
      return NextResponse.json(
        { error: 'Je kunt je eigen admin-rol niet verwijderen' },
        { status: 400 }
      )
    }

    // Update role in profiles table
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', userId)

    if (updateError) {
      return NextResponse.json(
        { error: 'Fout bij bijwerken rol: ' + updateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Rol succesvol bijgewerkt',
    })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
      { error: 'Interne serverfout' },
      { status: 500 }
    )
  }
}

