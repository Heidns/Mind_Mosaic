Mind Mosaic 🧩

Mind Mosaic is a high-performance productivity web application designed to help users piece together their focus and track their time effectively. It combines the structured Pomodoro Technique with a flexible Task Tracker, all backed by a secure, real-time cloud database.

🚀 Features

1. Dual Timing Modes

Pomodoro Mode: Customizable work/break cycles (default 25/5/15 mins). Automatically cycles through sessions with audio alerts.

Tracker Mode: A manual stopwatch for open-ended tasks. Perfect for tracking deep work sessions that don't fit into the Pomodoro structure.

2. Secure Authentication

Persistent Accounts: Sign up with Email and Password to access your data from any device.

Guest Access: Instant entry via Anonymous Authentication for users who want to try the app before committing to an account.

3. Real-time Session History

Logs every completed session to Cloud Firestore.

View a detailed history of your focus periods, including dates, durations, and session types.

4. Dynamic UI/UX

Adaptive Themes: The interface shifts colors (Slate for work, Sky Blue for breaks) to provide visual cues for the current phase.

Responsive Design: Fully optimized for mobile, tablet, and desktop viewing using Tailwind CSS.

🛠️ Tech Stack

Frontend: React.js (Hooks: useState, useEffect, useRef)

Styling: Tailwind CSS

Backend & Auth: Firebase Authentication

Database: Cloud Firestore

Environment: Node.js & NPM

⚙️ Installation & Setup

To run this project locally, follow these steps:

Clone the Repository:

git clone [https://github.com/YourUsername/mind-mosaic.git](https://github.com/YourUsername/mind-mosaic.git)
cd mind-mosaic


Install Dependencies:

npm install


Firebase Configuration:

Create a project at the Firebase Console.

Enable Email/Password and Anonymous providers in the Auth section.

Create a Firestore Database in production mode.

Add your Firebase configuration credentials to a .env file or directly in src/App.js.

Run the App:

npm start


The app will be available at http://localhost:3000.

🔒 Database Security Rules

To ensure user data privacy, use the following Firestore rules:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /artifacts/{appId}/users/{userId}/{documents=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}


👤 Author

Dhruv Chaturvedi

LinkedIn

GitHub

📄 License

This project is open-source and available under the MIT License.
