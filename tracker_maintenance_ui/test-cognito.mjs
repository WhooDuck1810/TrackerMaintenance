async function login() {
  const url = "https://cognito-idp.ap-southeast-2.amazonaws.com/";
  const payload = {
    AuthParameters: {
      USERNAME: "duc.nguyenthwork1810@gmail.com",
      PASSWORD: "AdminPass123!"
    },
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: "45tnhpknl4ikmb87n9ga2t81gp"
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": "AWSCognitoIdentityProviderService.InitiateAuth"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    console.log("Status:", response.status);
    console.log("Response:", data);
  } catch (error) {
    console.error("Error:", error);
  }
}

login();
