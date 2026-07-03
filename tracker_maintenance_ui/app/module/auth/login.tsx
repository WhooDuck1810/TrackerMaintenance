import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { AuthLayout } from '@/layouts/AuthLayout'
import { fetchAuthSession, signIn } from 'aws-amplify/auth'
import { saveAuth } from '@/lib/auth'

function LoginRedirect() {
  const { user, authStatus } = useAuthenticator((context) => [context.user, context.authStatus])
  const navigate = useNavigate()

  useEffect(() => {
    if (authStatus === 'authenticated' && user) {
      // Fetch the actual JWT token to send to Spring Boot
      fetchAuthSession().then((session) => {
        const token = session.tokens?.accessToken?.toString()
        if (token) {
          // We save it so the rest of the app can attach it to API calls
          saveAuth({ token, user: { username: user.username, role: 'Admin' } })
          
          // For now, redirect everyone to Admin Dashboard
          // (In a real app, you would read the role from Cognito Groups or the JWT claims)
          navigate('/admin/dashboard')
        }
      })
    }
  }, [authStatus, user, navigate])

  return null
}

const services = {
  async handleSignIn(formData: any) {
    const { username, password } = formData;
    return await signIn({
      username,
      password,
      options: {
        authFlowType: 'USER_PASSWORD_AUTH'
      }
    });
  }
};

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
