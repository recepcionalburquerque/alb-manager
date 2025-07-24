# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Connecting to a New Firebase Project

If you are facing authentication issues, the recommended solution is to create a new Firebase project and connect this application to it.

### Step 1: Create a new Firebase Project

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Click on **"Add project"** and follow the on-screen instructions to create a new project. You do not need to enable Google Analytics.

### Step 2: Create a Web App within your new project

1.  Inside your new project, click the **Web icon (</>)** to add a new web app.
2.  Give your app a nickname and click **"Register app"**.
3.  Firebase will show you your configuration credentials (apiKey, authDomain, etc.). **Keep this page open.**

### Step 3: Update Environment Variables in Firebase Studio

1.  In Firebase Studio, go to the **"Environment variables"** panel.
2.  Update each of the `NEXT_PUBLIC_FIREBASE_*` variables with the corresponding values from the Firebase configuration you just created.
3.  **Save** the changes. The development environment will restart automatically.

### Step 4: Enable Authentication in the new project

1.  In your new Firebase project console, go to the **Authentication** section.
2.  Click **"Get started"**.
3.  Under "Sign-in method", select **Email/Password** and enable it.

### Step 5: Create an Admin User

1.  In the **Authentication -> Users** tab, click **"Add user"**.
2.  Enter the email `albur1987@gmail.com` and a secure password.
3.  The application is already configured to recognize this email as an Administrator.

After completing these steps, your app will be connected to a fresh Firebase project, and authentication should work correctly in the deployed version.
