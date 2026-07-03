import { fetchAuthSession, signIn } from 'aws-amplify/auth'
import { Amplify } from 'aws-amplify'

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_PyAM0Irzs',
      userPoolClientId: '45tnhpknl4ikmb87n9ga2t81gp',
      loginWith: { email: true }
    }
  }
})

async function run() {
  await signIn({ username: 'duc.nguyenthwork1810@gmail.com', password: 'AdminPass123!', options: { authFlowType: 'USER_PASSWORD_AUTH' } })
  const session = await fetchAuthSession()
  const token = session.tokens?.idToken?.toString()
  
  // Test Dashboard Summary (to check if roles are mapped correctly and 403 is gone)
  let res = await fetch('http://3.26.73.45:8081/api/dashboard/summary', {
    headers: { Authorization: `Bearer ${token}` }
  })
  console.log('Dashboard summary status:', res.status)

  // Test Notifications Unread Count (to check if 500 error is gone)
  res = await fetch('http://3.26.73.45:8081/api/notifications/unread-count', {
    headers: { Authorization: `Bearer ${token}` }
  })
  console.log('Notifications unread count status:', res.status)
}

run().catch(console.error)
