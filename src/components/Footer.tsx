import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container mx-auto px-6 py-6 text-center text-muted-foreground text-sm">
        <p>&copy; {new Date().getFullYear()} RateEverything. All rights reserved.</p>
      </div>
    </footer>
  );
};
