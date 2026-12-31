import './globals.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthGate from '../components/AuthGate';
import HolidayBanner from '../components/HolidayBanner';

export const metadata = {
  title: 'Kolfe Study — 2027 Learning Portal',
  description: 'Past exams, digital textbooks, AI study tools, and school updates for 2027.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AuthGate>
          <HolidayBanner />
          <Navbar />
          {children}
          <Footer />
        </AuthGate>
      </body>
    </html>
  );
}
