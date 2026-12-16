import { HeadContent, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'

import { Outlet } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { HotkeysProvider, detectPlatform } from '@tanstack/react-hotkeys'
import { CommandMenu } from '../components/app/command-menu'
import { AnnouncementStrip, Rail } from '../components/app/rail'
import { Sfx } from '../components/app/sfx'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '../components/ui/sidebar'
import { Toaster } from '../components/ui/toast'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'

// Server reads the request's UA so the ⌘K / Ctrl+K label hydrates without a mismatch.
const getPlatform = createIsomorphicFn()
  .server(() => detectPlatform(getRequestHeader('user-agent')))
  .client(() => detectPlatform())

interface MyRouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Koma — seasonal anime chart',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  component: Shell,
  notFoundComponent: () => (
    <div className="py-16">
      <p className="font-comic text-xl text-primary-foreground">
        <span className="bg-primary px-2">404!</span>
      </p>
      <h1 className="font-display text-7xl leading-none">
        Page not found{' '}
        <Sfx word="zudon" tone="teal" className="ml-1 h-[0.5em] -rotate-6 align-top" />
      </h1>
    </div>
  ),
})

function Shell() {
  return (
    <HotkeysProvider defaultOptions={{ platform: getPlatform() }}>
      <Toaster>
        <SidebarProvider>
          <Rail />
          {/* min-w-0: without it long rows (airing titles) stretch the canvas past the viewport. */}
          <SidebarInset className="min-w-0">
            <AnnouncementStrip />
            <header className="sticky top-0 z-20 flex items-center gap-3 border-b-2 border-foreground bg-background px-4 py-2 md:px-8">
              <SidebarTrigger className="md:hidden" />
              <span className="font-display text-3xl leading-none md:hidden">
                KOMA<span className="text-primary">.</span>
              </span>
              <div className="ml-auto flex w-full max-w-72 justify-end">
                <CommandMenu />
              </div>
            </header>
            <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-10">
              <Outlet />
            </div>
            <footer className="border-t-2 border-foreground px-4 py-4 font-meta text-xs text-muted-foreground md:px-8">
              Data from{' '}
              <a href="https://anilist.co" className="underline hover:text-foreground">
                AniList
              </a>
              . Watchlist is stored in this browser, and synced to AniList if you connect it.
            </footer>
          </SidebarInset>
        </SidebarProvider>
      </Toaster>
    </HotkeysProvider>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
