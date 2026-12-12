type PageTitle = {
  title: string;
  test: (pathname: string) => boolean;
};

const pageTitles: PageTitle[] = [
  { title: "Обзор", test: (pathname) => pathname === "/" },
  {
    title: "Новый сотрудник",
    test: (pathname) => pathname === "/employees/new",
  },
  {
    title: "Редактирование",
    test: (pathname) => /^\/employees\/[^/]+\/edit$/.test(pathname),
  },
  {
    title: "Сотрудник",
    test: (pathname) => /^\/employees\/[^/]+$/.test(pathname),
  },
  {
    title: "Сотрудники",
    test: (pathname) => pathname === "/employees",
  },
  { title: "Онбординг", test: (pathname) => pathname.startsWith("/onboarding") },
  { title: "Новая заявка", test: (pathname) => pathname === "/leaves/new" },
  {
    title: "Календарь",
    test: (pathname) => pathname.startsWith("/leaves/calendar"),
  },
  {
    title: "Заявка",
    test: (pathname) => /^\/leaves\/[^/]+$/.test(pathname),
  },
  { title: "Отпуска", test: (pathname) => pathname === "/leaves" },
  {
    title: "Новая процедура",
    test: (pathname) => pathname === "/offboarding/new",
  },
  {
    title: "Увольнение",
    test: (pathname) => /^\/offboarding\/[^/]+$/.test(pathname),
  },
  {
    title: "Увольнения",
    test: (pathname) => pathname === "/offboarding",
  },
  { title: "Журнал", test: (pathname) => pathname.startsWith("/audit") },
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
