import Link from "next/link";
import LogoutButton from "./logout-button";

export default function Sidebar() {
  return (
    <>
      {/* =====================================================
          MOBILE HEADER
      ====================================================== */}

      <div className="bg-white shadow md:hidden">
        <div className="flex items-center justify-between px-4 py-4">

          {/* Mobile Logo + Name */}

          <Link
            href="/"
            className="flex items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white">
              <img
                src="/logo.png"
                alt="Herbalife Wellness Club"
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <h1 className="font-bold text-gray-900">
                Wellness Club
              </h1>

              <p className="text-xs text-gray-500">
                Management System
              </p>
            </div>
          </Link>

          {/* Mobile Menu */}

          <details className="relative">
            <summary className="flex h-12 w-12 cursor-pointer list-none items-center justify-center rounded-xl bg-emerald-50 text-2xl text-emerald-700">
              ☰
            </summary>

            <div className="absolute right-0 top-14 z-[999] w-72 rounded-2xl bg-white p-4 shadow-2xl">

              <nav className="space-y-2">

                <Link
                  href="/"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  🏠 Dashboard
                </Link>

                <Link
                  href="/members"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  👥 Members
                </Link>

                <Link
                  href="/members/profile"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  👤 Member Profile
                </Link>

                <Link
                  href="/wellness-evaluation"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  🌿 Wellness Evaluation
                </Link>

                <Link
                  href="/measurements"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  📏 Measurements
                </Link>

                <Link
                  href="/visits"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  📅 Daily Visits
                </Link>

                <Link
                  href="/payments"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  💳 Payments
                </Link>

                <Link
                  href="/reports"
                  className="block rounded-xl p-4 hover:bg-emerald-50"
                >
                  📊 Reports
                </Link>

                {/* Mobile Sign Out */}

                <div className="mt-3 border-t border-gray-200 pt-3">
                  <LogoutButton />
                </div>

              </nav>

            </div>
          </details>

        </div>
      </div>


      {/* =====================================================
          DESKTOP SIDEBAR
      ====================================================== */}

      <aside className="wellness-sidebar hidden min-h-screen w-64 shrink-0 flex-col px-5 py-6 md:flex">

        {/* Logo + App Name */}

        <Link
          href="/"
          className="mb-10 flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white">
            <img
              src="/logo.png"
              alt="Herbalife Wellness Club"
              className="h-full w-full object-contain"
            />
          </div>

          <div>
            <h1 className="font-bold text-gray-900">
              Wellness Club
            </h1>

            <p className="text-xs text-gray-500">
              Management System
            </p>
          </div>
        </Link>


        {/* Navigation */}

        <nav className="space-y-2">

          <Link
            href="/"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            🏠 Dashboard
          </Link>

          <Link
            href="/members"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            👥 Members
          </Link>

          <Link
            href="/members/profile"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            👤 Member Profile
          </Link>

          <Link
            href="/wellness-evaluation"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            🌿 Wellness Evaluation
          </Link>

          <Link
            href="/measurements"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            📏 Measurements
          </Link>

          <Link
            href="/visits"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            📅 Daily Visits
          </Link>

          <Link
            href="/payments"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            💳 Payments
          </Link>

          <Link
            href="/reports"
            className="block rounded-xl p-3 hover:bg-emerald-50"
          >
            📊 Reports
          </Link>

        </nav>


        {/* Desktop Sign Out */}

        <div className="mt-auto border-t border-gray-200 pt-4">
          <LogoutButton />
        </div>

      </aside>
    </>
  );
}