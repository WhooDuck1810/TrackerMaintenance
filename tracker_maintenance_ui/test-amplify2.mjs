import { Amplify } from 'aws-amplify';
import { signIn } from 'aws-amplify/auth';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_PyAMOIrzs',
      userPoolClientId: '45tnhpknl4ikmb87n9ga2t81gp',
      loginWith: {
        email: true
      }
    }
  }
});

async function testAmplifyLogin() {
  try {
    const response = await signIn({
      username: 'duc.nguyenthwork1810@gmail.com',
      password: 'AdminPass123!',
      options: {
        authFlowType: 'USER_PASSWORD_AUTH'
      }
    });
    console.log("Success with USER_PASSWORD_AUTH!", response);
  } catch (error) {
    console.error("Amplify Auth Error with USER_PASSWORD_AUTH:");
    console.error("Name:", error.name);
    console.error("Message:", error.message);
  }
}

testAmplifyLogin();
