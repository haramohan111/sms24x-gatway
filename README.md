# sms24x Gateway (Android)

Sends SMS from the phone's own SIM when your sms24x website asks. React Native CLI + TypeScript + a small Java native module.

## Pair
Website → SIM SMS → Phones → scan the QR in the app (or type Server URL + Device token).

## API used (served by the sms24x website)
Bearer token header on every call: `POST /api/sms/device/register|heartbeat|status|disconnect`, `GET /api/sms/device/pending`.

## Honest status rules
- `sent` only when Android confirms the radio accepted every part.
- `delivered` only when the network returns a delivery report (status report) for every part.
- A message whose result is unknown (app closed mid-send) is shown as failed, never as sent.
- Hourly/daily limits are enforced on the phone; over the limit, messages stay pending on the server.
- The app must stay open (screen kept on while paired). A background foreground-service is a later step.

## Build
`npm install` then `cd android && ./gradlew assembleRelease`, or run the GitHub Action "Build APK".
Release is signed with the template debug key. Create your own keystore before publishing.
Use only for messages people agreed to receive; commercial use needs TRAI/DLT compliance.
