export const SITE_NAME = 'ANABO Roadtrip Madagascar'

export const SITE_DESCRIPTION =
  'Madagascar Car Rental with Driver-Guide - Malagasy Company'

/** URL publique du site, sans barre oblique finale. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://roadtrip.anabo.mg'
).replace(/\/+$/, '')
