import {clientsClaim as workbox_core_clientsClaim} from 'E:/ProjectSocratus/node_modules/workbox-core/clientsClaim.mjs';
import {precacheAndRoute as workbox_precaching_precacheAndRoute} from 'E:/ProjectSocratus/node_modules/workbox-precaching/precacheAndRoute.mjs';
import {cleanupOutdatedCaches as workbox_precaching_cleanupOutdatedCaches} from 'E:/ProjectSocratus/node_modules/workbox-precaching/cleanupOutdatedCaches.mjs';
import {registerRoute as workbox_routing_registerRoute} from 'E:/ProjectSocratus/node_modules/workbox-routing/registerRoute.mjs';
import {NavigationRoute as workbox_routing_NavigationRoute} from 'E:/ProjectSocratus/node_modules/workbox-routing/NavigationRoute.mjs';
import {createHandlerBoundToURL as workbox_precaching_createHandlerBoundToURL} from 'E:/ProjectSocratus/node_modules/workbox-precaching/createHandlerBoundToURL.mjs';/**
 * Welcome to your Workbox-powered service worker!
 *
 * You'll need to register this file in your web app.
 * See https://goo.gl/nhQhGp
 *
 * The rest of the code is auto-generated. Please don't update this file
 * directly; instead, make changes to your Workbox build configuration
 * and re-run your build process.
 * See https://goo.gl/2aRDsh
 */




self.skipWaiting();
workbox_core_clientsClaim();
/**
 * The precacheAndRoute() method efficiently caches and responds to
 * requests for URLs in the manifest.
 * See https://goo.gl/S9QRab
 */
workbox_precaching_precacheAndRoute([
  {
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  },
  {
    "url": "index.html",
    "revision": "10388425b4d3f7fe6588c48cfeda373f"
  },
  {
    "url": "icon.svg",
    "revision": "62f3aaa47c161f50c0b35658448f3c4f"
  },
  {
    "url": "assets/KaTeX_Typewriter-Regular-D3Ib7_Hf.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Typewriter-Regular-CO6r4hn1.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Typewriter-Regular-C0xS9mPB.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size4-Regular-DWFBv043.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size4-Regular-Dl5lxZxV.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size4-Regular-BF-4gkZK.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size3-Regular-DgpXs0kz.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size3-Regular-CTq5MqoE.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size2-Regular-oD1tc_U0.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size2-Regular-Dy4dx90m.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size2-Regular-B7gKUWhC.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size1-Regular-mCD8mA8B.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size1-Regular-Dbsnue_I.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Size1-Regular-C195tn64.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Script-Regular-D5yQViql.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Script-Regular-D3wIWfF6.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Script-Regular-C5JkGWo-.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Regular-DDBCnlJ7.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Regular-CS6fqUqJ.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Regular-BNo7hRIc.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Italic-YYjJ1zSn.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Italic-DN2j7dab.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Italic-C3H0VqGB.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Bold-DbIhKOiC.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Bold-D1sUS0GD.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_SansSerif-Bold-CFMepnvq.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-Italic-t53AETM-.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-Italic-flOr_0UB.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-Italic-DA0__PXp.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-BoldItalic-iY-2wyZ7.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-BoldItalic-CZnvNsCZ.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Math-BoldItalic-B3XSjfu4.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Regular-ypZvNtVU.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Regular-Dr94JaBh.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Regular-B22Nviop.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Italic-NWA7e6Wa.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Italic-BMLOBm91.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Italic-3WenGoN9.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-BoldItalic-SpSLRI95.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-BoldItalic-DzxPMmG6.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-BoldItalic-DxDJ3AOS.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Bold-waoOVXN0.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Bold-Jm3AIy58.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Main-Bold-Cx986IdX.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Regular-Dxdc4cR9.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Regular-CTYiF6lA.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Regular-CB_wures.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Bold-CL6g_b3V.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Bold-BsDP51OF.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Fraktur-Bold-BdnERNNW.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Regular-wX97UBjC.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Regular-Di6jR-x-.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Regular-CTRA-rTL.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Bold-Dq_IR9rO.woff2",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Bold-BEiXGLvX.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_Caligraphic-Bold-ATXxdsX0.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_AMS-Regular-DRggAlZN.ttf",
    "revision": null
  },
  {
    "url": "assets/KaTeX_AMS-Regular-DMm9YOAa.woff",
    "revision": null
  },
  {
    "url": "assets/KaTeX_AMS-Regular-BQhdFMY1.woff2",
    "revision": null
  },
  {
    "url": "assets/index-BtKaaSgO.css",
    "revision": null
  },
  {
    "url": "assets/index-BBY8rEKg.js",
    "revision": null
  },
  {
    "url": "icon.svg",
    "revision": "62f3aaa47c161f50c0b35658448f3c4f"
  },
  {
    "url": "manifest.webmanifest",
    "revision": "0247451f97e5a39f994bfe1a91722400"
  }
], {});
workbox_precaching_cleanupOutdatedCaches();workbox_routing_registerRoute(new workbox_routing_NavigationRoute(workbox_precaching_createHandlerBoundToURL("index.html")));


