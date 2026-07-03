import { Amplify } from 'aws-amplify';
import { signIn, fetchAuthSession } from 'aws-amplify/auth';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_PyAMOIrzs',
      userPoolClientId: '45tnhpknl4ikmb87n9ga2t81gp',
      loginWith: { email: true }
    }
  }
});

async function testFullFlow() {
  try {
    // Step 1: Login with Cognito
    await signIn({
      username: 'duc.nguyenthwork1810@gmail.com',
      password: 'AdminPass123!',
      options: { authFlowType: 'USER_PASSWORD_AUTH' }
    });
    console.log('✅ Cognito login successful');

    // Step 2: Get the ID token
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    console.log('✅ Got ID token:', idToken?.substring(0, 50) + '...');

    // Step 3: Call the backend dashboard API
    const response = await fetch('http://3.26.73.45:8081/api/dashboard?startDate=2026-01-01&endDate=2026-12-31', {
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      }
    });
    const text = await response.text();
    console.log(`📡 Backend response status: ${response.status}`);
    console.log(`📡 Backend response body: ${text.substring(0, 200)}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testFullFlow();
