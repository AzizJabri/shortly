# Shortly - Link Shortener

## Overview
Shortly is a link shortening service accessible at [shortly.azizjb.tn](https://shortly.azizjb.tn). It allows users to create short, shareable links and track their performance metrics. The service offers different features based on user account types, making it suitable for both casual and premium users.

## Features
- **Link Creation Limits**:
  - **Anonymous Users**: Create 1 short link every 24 hours.
  - **Logged-in Free Users**: Create up to 5 short links per day.
  - **Premium Users**: Create unlimited short links.
- **Metrics Tracking**: Premium users can access detailed analytics for their links, including click counts and other metrics.
- **User-Friendly Interface**: Intuitive design for seamless link creation and management.

## Tech Stack
- **Backend**: Node.js with Express.js for handling API requests and server-side logic.
- **Database**: MongoDB for storing link and user data.
- **Frontend**: Angular for a dynamic and responsive user interface.
- **UI Framework**: DaisyUI for streamlined and modern UI components.

## Database Schemas
The project uses the following MongoDB schemas:
- **AnonymousLink**: Stores data for links created by anonymous users.
- **Link**: Stores data for links created by registered users.
- **Click**: Tracks click metrics for each link, including timestamps and other relevant data.
- **User**: Manages user account information, including subscription status.
- **Token**: Email verification tokens.
- **ResetToken**: Password reset tokens, stored hashed.

## Getting Started
You need Node.js 24.15 or newer (24.x).

```bash
git clone https://github.com/AzizJabri/shortly.git
cd shortly

# API on http://localhost:3000, with an in-memory database and sample data
cd server
npm install
npm run dev:memory

# Website on http://localhost:4200, in another terminal
cd client
npm install
npm start
```

The sample users are `free@example.com` and `premium@example.com`, both with the password `Password123`.
Emails are printed in the API console.

To use your own database and [Resend](https://resend.com) account, and to run the tests, see
[server/README.md](server/README.md) and [client/README.md](client/README.md).

### Usage
- Access the application at `http://localhost:4200` (or the deployed URL: [shortly.azizjb.tn](https://shortly.azizjb.tn)).
- Anonymous users can create links directly from the homepage.
- Register or log in to access additional link creation and tracking features.
- Premium users can view detailed metrics for their links in the dashboard.

## Contributing
Contributions are welcome! Please follow these steps:
1. Fork the repository.
2. Create a new branch (`git checkout -b feature/your-feature`).
3. Commit your changes (`git commit -m 'Add your feature'`).
4. Push to the branch (`git push origin feature/your-feature`).
5. Open a pull request.

