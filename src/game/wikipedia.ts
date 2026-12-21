import type { Locale } from '../i18n/locale'
import type { PlaceInfo } from './types'

export interface WikipediaLink {
  /** Language of the article: the UI language, or English where that has no article. */
  lang: Locale
  url: string
}

/** The Wikipedia article on a place in the UI language, else the English one (spec §2, reveal). */
export function wikipediaLink(info: PlaceInfo, locale: Locale): WikipediaLink {
  const own = info.wiki[locale]
  const lang = own ? locale : 'en'
  const title = (own ?? info.wiki.en).replaceAll(' ', '_')
  // Wikipedia's own style: keep the characters that are safe in a path readable.
  const path = encodeURIComponent(title).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2F/g, '/')
  return { lang, url: `https://${lang}.wikipedia.org/wiki/${path}` }
}
