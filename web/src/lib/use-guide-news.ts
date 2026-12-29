'use client'

import { useEffect, useState } from 'react'
import { freshNews, GUIDE_SEEN_EVENT, guideByKey, guideKeysForMenu, guideSeenStorageKey, newsVersion } from '@/lib/admin-guides'
import { adminMenu } from '@/lib/admin-menu'

/** Pages dont le guide a des nouveautés pas encore lues sur cet appareil (point orange du menu et des onglets). */
export function useGuideNews(role: string): Set<string> {
  const [hrefs, setHrefs] = useState<Set<string>>(new Set())
  useEffect(() => {
    const refresh = () => {
      const unseen = (key: string) => {
        const news = freshNews(guideByKey(key))
        if (!news) return false
        try {
          return localStorage.getItem(guideSeenStorageKey(key)) !== newsVersion(news)
        } catch {
          return false
        }
      }
      const pages = adminMenu(role).flatMap((section) => section.pages)
      setHrefs(new Set(pages.filter((page) => guideKeysForMenu(page.href, role).some(unseen)).map((page) => page.href)))
    }
    refresh()
    window.addEventListener(GUIDE_SEEN_EVENT, refresh)
    return () => window.removeEventListener(GUIDE_SEEN_EVENT, refresh)
  }, [role])
  return hrefs
}
