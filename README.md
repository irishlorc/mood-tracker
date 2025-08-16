# MoodTrack

A privacy-focused mood tracking app that helps you understand and monitor your emotional well-being. Track your daily moods, add notes, view trends, and export your data, all while keeping your information secure on your device.

## Features

- Daily mood tracking with emoji or numeric scale (1-5)
- Optional notes for each entry
- Calendar view with mood indicators
- Weekly and monthly trend analysis
- Customizable reminders
- Data export and import via CSV
- Dark mode support
- Privacy-focused, all data stays on device

## Tech Stack

- Expo / React Native
- TypeScript
- React Navigation
- Zustand for state management
- SQLite for local storage
- Victory Native for charts
- Date-fns for date manipulation
- Expo Notifications for reminders
- Jest and React Native Testing Library for testing

## Getting Started

### Prerequisites

- Node.js 20.x (use .nvmrc)
- npm
- iOS Simulator / Android Emulator for local development

### Installation

1. Clone the repository
```bash
git clone https://github.com/irishlorc/mood-tracker.git
cd mood-tracker
```

2. Install dependencies
```bash
npm install
```

3. Start the development server
```bash
npm run dev
```

### Development Scripts

- `npm run dev` - Start Expo development server
- `npm run ios` - Run on iOS simulator
- `npm run android` - Run on Android emulator
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript checks
- `npm run format` - Format code with Prettier

## CSV Format

The app supports CSV export and import with the following format:
```csv
date,mood,moodEmoji,note,createdAt,updatedAt
2025-08-16,5,😊,Had a great day!,2025-08-16T10:00:00Z,2025-08-16T10:00:00Z
```

All dates are in YYYY-MM-DD format and timestamps in ISO 8601.

## Contributing

1. Create a feature branch (`git checkout -b feat/amazing-feature`)
2. Follow conventional commits
3. Ensure tests pass
4. Open a Pull Request

## Privacy

MoodTrack is designed with privacy in mind. All data is stored locally on your device. No analytics or tracking. No data is sent to external servers.

## License

MIT
