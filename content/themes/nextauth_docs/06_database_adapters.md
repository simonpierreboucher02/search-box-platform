# NextAuth.js (Auth.js)
## 6. Database Adapters

A **database adapter** connects Auth.js to your persistence layer so it can store users, accounts, sessions, and verification tokens. Adapters are required for database sessions and for email/magic-link flows. This chapter covers the adapter model and configures the two most popular options: **Prisma** and **Drizzle**.

### 6.1 What an Adapter Does

An adapter is an object implementing a set of CRUD methods (`createUser`, `getUser`, `linkAccount`, `createSession`, `useVerificationToken`, etc.) that Auth.js calls during the auth lifecycle. You rarely call these yourself — Auth.js does.

You need an adapter when you want to:

- Persist users and their linked OAuth accounts.
- Use **database sessions** (Chapter 5).
- Use **email / magic-link** providers (verification tokens must be stored).

You do **not** need an adapter for JWT-only OAuth or Credentials login.

### 6.2 The Standard Schema

Auth.js defines a canonical schema with four core models:

| Model | Purpose |
|---|---|
| **User** | The person: `id`, `name`, `email`, `emailVerified`, `image`. |
| **Account** | A provider link with OAuth tokens: `provider`, `providerAccountId`, `access_token`, `refresh_token`, `expires_at`, etc. |
| **Session** | A database session: `sessionToken`, `userId`, `expires`. |
| **VerificationToken** | Magic-link tokens: `identifier`, `token`, `expires`. |

### 6.3 Prisma Adapter

Install the adapter and Prisma client:

```bash
npm install @prisma/client @auth/prisma-adapter
npm install -D prisma
```

Define the schema (`prisma/schema.prisma`):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String?   @unique
  emailVerified DateTime?
  image         String?
  role          String    @default("user")
  accounts      Account[]
  sessions      Session[]
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String
  expires    DateTime

  @@unique([identifier, token])
}
```

Generate the client and apply migrations:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

Create a singleton client and wire the adapter:

```ts
// lib/prisma.ts
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }
export const prisma = globalForPrisma.prisma ?? new PrismaClient()
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
```

```ts
// auth.ts
import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import authConfig from "./auth.config"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  ...authConfig,
})
```

### 6.4 Drizzle Adapter

Install the dependencies (plus a DB driver, e.g. `postgres`):

```bash
npm install drizzle-orm @auth/drizzle-adapter postgres
npm install -D drizzle-kit
```

Define the schema (`schema.ts`):

```ts
import { pgTable, text, timestamp, integer, primaryKey } from "drizzle-orm/pg-core"

export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
})

export const accounts = pgTable(
  "account",
  {
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    pk: primaryKey({ columns: [account.provider, account.providerAccountId] }),
  }),
)

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
})

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => ({ pk: primaryKey({ columns: [vt.identifier, vt.token] }) }),
)
```

Generate and apply migrations with `drizzle-kit`:

```bash
npx drizzle-kit generate
npx drizzle-kit push
```

Wire the adapter, passing your Drizzle instance:

```ts
// auth.ts
import NextAuth from "next-auth"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
import { db } from "@/lib/db"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  session: { strategy: "database" },
  providers: [/* ... */],
})
```

If your table names differ from the defaults, pass them explicitly as the second argument:

```ts
DrizzleAdapter(db, {
  usersTable: users,
  accountsTable: accounts,
  sessionsTable: sessions,
  verificationTokensTable: verificationTokens,
})
```

### 6.5 Edge Compatibility Note

Most database drivers (and adapters) are **Node-only** and cannot run in the Edge runtime used by middleware. This is why Chapter 2 recommends splitting `auth.config.ts` (edge-safe) from `auth.ts` (which contains the adapter). Keep the adapter out of any code that the middleware imports.

### 6.6 Other Supported Adapters

Auth.js ships official adapters for many backends, including: MongoDB (`@auth/mongodb-adapter`), Supabase (`@auth/supabase-adapter`), Neon, PlanetScale, DynamoDB, Firebase, Kysely, TypeORM, and more — all under the `@auth/*-adapter` naming convention.

### Key Takeaways

- Adapters persist the four core models: **User, Account, Session, VerificationToken**.
- You need an adapter for **database sessions** and **email/magic-link** flows; not for JWT-only login.
- **Prisma** (`@auth/prisma-adapter`) and **Drizzle** (`@auth/drizzle-adapter`) are the most common choices.
- Keep adapters in **`auth.ts`**, never in edge middleware — they are Node-only.
- Custom table/model names can be mapped via adapter options.
