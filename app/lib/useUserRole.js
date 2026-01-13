'use client'

import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export function useUserRole() {
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        setLoading(true)
        
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setRole(null)
          setLoading(false)
          return
        }

        // Fetch role from profiles table
        const { data, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

        if (error) {
          // If profile doesn't exist, default to null
          if (error.code === 'PGRST116') {
            console.warn('No profile found for user, role will be null')
            setRole(null)
          } else {
            console.error('Error fetching user role:', error)
            setRole(null)
          }
        } else {
          setRole(data?.role || null)
        }
      } catch (err) {
        console.error('Error in fetchUserRole:', err)
        setRole(null)
      } finally {
        setLoading(false)
      }
    }

    fetchUserRole()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      fetchUserRole()
    })

    return () => subscription.unsubscribe()
  }, [])

  return { role, isAdmin: role === 'admin', loading }
}

