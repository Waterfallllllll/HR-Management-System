type PageTitle = {
  title: string;
  test: (pathname: string) => boolean;
};

const pageTitles: PageTitle[] = [
  { title: "Overview", test: (pathname) => pathname === "/" },
  {
    title: "New employee",
    test: (pathname) => pathname === "/employees/new",
  },
  {
    title: "Edit profile",
    test: (pathname) => /^\/employees\/[^/]+\/edit$/.test(pathname),
  },
  {
    title: "Employee",
    test: (pathname) => /^\/employees\/[^/]+$/.test(pathname),
  },
  {
    title: "Employees",
    test: (pathname) => pathname === "/employees",
  },
  { title: "Onboarding", test: (pathname) => pathname.startsWith("/onboarding") },
  { title: "New request", test: (pathname) => pathname === "/leaves/new" },
  {
    title: "Calendar",
    test: (pathname) => pathname.startsWith("/leaves/calendar"),
  },
  {
    title: "Request",
    test: (pathname) => /^\/leaves\/[^/]+$/.test(pathname),
  },
  { title: "Leave", test: (pathname) => pathname === "/leaves" },
  {
    title: "New offboarding",
    test: (pathname) => pathname === "/offboarding/new",
  },
  {
    title: "Offboarding",
    test: (pathname) => /^\/offboarding\/[^/]+$/.test(pathname),
  },
  {
    title: "Offboarding",
    test: (pathname) => pathname === "/offboarding",
  },
  { title: "Audit log", test: (pathname) => pathname.startsWith("/audit") },
];

export function getPageTitle(pathname: string) {
  return pageTitles.find((page) => page.test(pathname))?.title ?? "Northwind HR";
}

export function isNavItemActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  if (href === "/leaves") {
    return (
      pathname === "/leaves" ||
      (pathname.startsWith("/leaves/") &&
        !pathname.startsWith("/leaves/calendar"))
    );
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
