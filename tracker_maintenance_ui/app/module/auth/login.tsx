import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { AuthLayout } from '@/layouts/AuthLayout'
import { fetchAuthSession, signIn } from 'aws-amplify/auth'
import { saveStoredAuth } from '@/lib/api'

function LoginRedirect() {
  const { user, authStatus } = useAuthenticator((context) => [context.user, context.authStatus])
  const navigate = useNavigate()

  useEffect(() => {
    if (authStatus === 'authenticated' && user) {
      fetchAuthSession().then((session) => {
        const token = session.tokens?.idToken?.toString()
        const email = session.tokens?.idToken?.payload?.email as string | undefined
        if (token) {
          // Save the Cognito ID token in the standard StoredAuth shape
          saveStoredAuth({
            id: user.userId ?? user.username,
            username: email ?? user.username,
            roles: ['ADMIN'],
            token: token,
            authenticated: true
          })
          navigate('/admin/dashboard')
        }
      })
    }
  }, [authStatus, user, navigate])

  return null
}

const services = {
  async handleSignIn(formData: { username: string; password: string }) {
    const { username, password } = formData
    return await signIn({
      username,
      password,
      options: {
        authFlowType: 'USER_PASSWORD_AUTH'
      }
    })
  }
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <div className="w-full bg-white p-4 rounded-xl shadow-sm dark:bg-slate-800">
        <Authenticator services={services} loginMechanisms={['email']} hideSignUp={false}>
          <LoginRedirect />
        </Authenticator>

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
