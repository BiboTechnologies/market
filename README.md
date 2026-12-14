# SANYU Hospital Community Outreach

This project is a mobile-first, three-page outreach application.

## Pages
- `index.html` — marketer login, account creation and password reset.
- `facilities.html` — complete workspace with bottom navigation for Home, Registrations, Facilities and Profile.
- `profile.html` — standalone marketer profile page.

## Main features
- Firebase email/password authentication.
- Dynamic registration forms for boda boda riders, pregnant women, medical facilities, schools, companies, churches and other contacts.
- Rider registration saves directly without OTP verification.
- Registrations write to the existing `bodaProgram` Realtime Database paths.
- The Facilities directory reads the same registration records, so organisations do not need to be entered twice.
- Search and category filtering, contact selection, WhatsApp chat links and SMS integration placeholder.
- Boda boda stage registration and listing.
- Marketer profile editing.

## Firebase
The existing SANYU Firebase project configuration and Realtime Database paths are retained in `js/app.js`.

## Messaging integration notes
- WhatsApp chat links open the selected contact's chat with a prefilled message. A user must press Send in WhatsApp.
- Automatic WhatsApp number validation requires a secure backend connected to the WhatsApp Business Platform. This browser-only build does not claim to verify WhatsApp accounts.
- Bulk SMS requires a deployed secure SMS backend. Replace `SMS_API_URL` in `js/app.js` with that backend URL. Do not put provider secret keys in browser code.

## Deployment
Upload the complete folder to the same static hosting location. Serve it over HTTPS and ensure Firebase Authentication and Realtime Database rules allow the intended marketer operations.
