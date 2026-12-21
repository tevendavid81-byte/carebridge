# CareBridge – React Native (Expo)

Native port of the CareBridge website's mobile app: onboarding, home, tracker, doctor console, and register (Khmer + English, saved on the device).

```bash
npx create-expo-app@latest carebridge-app --template blank
cd carebridge-app
# copy App.js and the src/ folder from this project over the generated ones
npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @expo/vector-icons react-native-svg expo-linear-gradient @react-native-async-storage/async-storage
npx expo start --tunnel
```
Also install: npx expo install expo-notifications
