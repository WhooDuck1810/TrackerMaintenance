import { Amplify } from 'aws-amplify';
import { signIn, fetchAuthSession } from 'aws-amplify/auth';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_PyAM0Irzs',
      userPoolClientId: '45tnhpknl4ikmb87n9ga2t81gp',
      loginWith: { email: true }
    }
  }
});

const result = await signIn({
  username: 'duc.nguyenthwork1810@gmail.com',
  password: 'AdminPass123!',
  options: { authFlowType: 'USER_PASSWORD_AUTH' }
});

const session = await fetchAuthSession();
const idToken = session.tokens?.idToken?.toString();

const r = await fetch('http://3.26.73.45:8081/api/tickets?page=0&size=1', {
  headers: { Authorization: `Bearer ${idToken}` }
});

console.log('Status:', r.status, r.status === 200 ? '✅ SUCCESS - Auth works end-to-end!' : '❌ Still failing');
const body = await r.text();
console.log('Body preview:', body.substring(0, 200));
