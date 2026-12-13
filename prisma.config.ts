import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // env() бросает ошибку, если переменной нет. prisma generate базу не
    // открывает, а CI запускает тесты без .env — строка может отсутствовать.
    url: process.env.DATABASE_URL,
  },
});
