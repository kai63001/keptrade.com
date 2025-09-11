import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-gray-400">Sign in to your Keptrade account</p>
        </div>
        <SignIn 
          appearance={{
            elements: {
              rootBox: "mx-auto",
              card: "bg-neutral-900 border border-neutral-800 shadow-2xl",
              headerTitle: "text-white",
              headerSubtitle: "text-gray-400",
              socialButtonsBlockButton: "border border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700",
              socialButtonsBlockButtonText: "text-white",
              formButtonPrimary: "bg-white text-black hover:bg-gray-200",
              formFieldInput: "bg-neutral-800 border-neutral-700 text-white",
              formFieldLabel: "text-white",
              identityPreviewEditButton: "text-white",
              footerActionLink: "text-white hover:text-gray-300"
            }
          }}
        />
      </div>
    </div>
  );
}