import { Header } from "@/components/layouts/header";

// The chat pages have their own sidebar and top bar; only sign-in keeps the plain header.
export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
