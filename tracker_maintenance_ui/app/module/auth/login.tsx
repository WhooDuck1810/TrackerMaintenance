import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthLayout } from '@/layouts/AuthLayout'
import { getAuth, getPrimaryUiRole, login, saveAuth } from '@/lib/auth'

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const authUser = await login({ username, password })
      saveAuth(authUser)

      // The API returns roles as objects; the saved login has them as plain names
      const role = getPrimaryUiRole(getAuth())
      const nextRoute =
        role === 'Admin'
          ? '/admin/dashboard'
          : role === 'Manager'
            ? '/manager/dashboard'
            : role === 'Technician'
              ? '/technician/my-tickets'
              : '/reporter/my-tickets'

      navigate(nextRoute)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className='w-full bg-white p-6 rounded-xl shadow-sm dark:bg-slate-800'>
        <h1 className='mb-4 text-center text-2xl font-semibold text-slate-900 dark:text-slate-100'>
          Sign in to your account
        </h1>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label htmlFor='username' className='block text-sm font-medium text-slate-700 dark:text-slate-300'>
              Email or username
            </label>
            <input
              id='username'
              type='text'
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className='mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/20'
              placeholder='Email or username'
            />
          </div>

          <div>
            <label htmlFor='password' className='block text-sm font-medium text-slate-700 dark:text-slate-300'>
              Password
            </label>
            <input
              id='password'
              type='password'
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className='mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/20'
              placeholder='Password'
            />
          </div>

          {error && <p className='text-sm text-rose-600'>{error}</p>}

          <button
            type='submit'
            disabled={loading || !username || !password}
            className='w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60'
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className='text-center text-sm text-slate-500 dark:text-slate-400 mt-4'>
          Return to{' '}
          <Link to='/' className='font-medium text-blue-600 hover:underline dark:text-blue-400'>
            Welcome
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
