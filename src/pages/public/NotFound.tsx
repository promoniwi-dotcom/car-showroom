import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="text-6xl font-serif font-bold text-[#C9A24B]">404</div>
      <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">Page Not Found</h1>
      <p className="text-sm text-[#9A978F]">
        The page or vehicle listing you are looking for does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A]"
      >
        Back to Home
      </Link>
    </div>
  );
}
