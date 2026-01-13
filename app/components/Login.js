'use client'

import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [showPasswordReset, setShowPasswordReset] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetLoading, setResetLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      setMessage({ type: 'success', text: 'Succesvol ingelogd!' })
      // Reload page to trigger auth check
      window.location.reload()
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Er is een fout opgetreden bij het inloggen',
      })
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()
    setResetLoading(true)
    setMessage({ type: '', text: '' })

    try {
      if (!resetEmail) {
        setMessage({
          type: 'error',
          text: 'Vul een e-mailadres in',
        })
        setResetLoading(false)
        return
      }

      // Get the current URL for redirect
      const redirectUrl = `${window.location.origin}/reset-password`

      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: redirectUrl,
      })

      if (error) throw error

      setMessage({
        type: 'success',
        text: 'Reset link verzonden naar je e-mail. Controleer je inbox.',
      })
      
      setResetEmail('')
      setTimeout(() => {
        setShowPasswordReset(false)
        setMessage({ type: '', text: '' })
      }, 3000)
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Er is een fout opgetreden bij het verzenden van de reset link',
      })
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-gray-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-block mb-4">
            <div className="bg-green-700 text-white px-6 py-3 rounded-lg border-b-4 border-red-600">
              <h1 className="text-4xl font-bold mb-1">Best Star Meat</h1>
              <div className="h-1 bg-red-600 w-3/4 mx-auto"></div>
            </div>
          </div>
          <p className="text-gray-700 font-medium">Voorraadbeheer Systeem</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          {/* Form Content */}
          <div className="p-6 sm:p-8">
            {/* Messages */}
            {message.text && (
              <div
                className={`mb-4 p-4 rounded-lg ${
                  message.type === 'error'
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-green-50 text-green-800 border border-green-200'
                }`}
              >
                <p className="text-sm font-medium">{message.text}</p>
              </div>
            )}

            {/* Password Reset Form */}
            {showPasswordReset ? (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">Wachtwoord Vergeten?</h2>
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-2">
                      E-mailadres
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                      placeholder="jouw@email.nl"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                    >
                      {resetLoading ? 'Verzenden...' : 'Reset Link Versturen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordReset(false)
                        setResetEmail('')
                        setMessage({ type: '', text: '' })
                      }}
                      className="px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                    >
                      Annuleren
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Login Form */
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-2">
                    E-mailadres
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    placeholder="jouw@email.nl"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 mb-2">
                    Wachtwoord
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  {loading ? 'Inloggen...' : 'Inloggen'}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordReset(true)
                      setMessage({ type: '', text: '' })
                    }}
                    className="text-sm text-green-600 hover:text-green-800 underline"
                  >
                    Wachtwoord Vergeten?
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

