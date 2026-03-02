import { Amplify } from 'aws-amplify'

/**
 * AWS Amplify Configuration
 * Configures Amplify to use the shared Cognito user pool with the VS Code extension
 */
export const configureAmplify = () => {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
        userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
        loginWith: {
          email: true,
        },
      },
    },
  })
}
