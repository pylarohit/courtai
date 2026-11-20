import AuthPage from "./auth/page";

// Re-export AuthPage as the home page for instant access at http://localhost:3000
// The full implementation and backend API are located in: src/app/auth/
export default function Home() {
  return <AuthPage />;
}
