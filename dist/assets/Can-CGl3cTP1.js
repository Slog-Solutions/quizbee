import{c as i,l as o,G as u,j as a}from"./index-BVJGmCp7.js";/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const c={name:"accessibility",size:24,node:[["circle",{cx:"16",cy:"4",r:"1",key:"1grugj"}],["path",{d:"m18 19 1-7-6 1",key:"r0i19z"}],["path",{d:"m5 8 3-3 5.5 3-2.36 3.5",key:"9ptxx2"}],["path",{d:"M4.24 14.5a5 5 0 0 0 6.88 6",key:"10kmtu"}],["path",{d:"M13.76 17.5a5 5 0 0 0-6.88-6",key:"2qq6rc"}]]};c.node;const y=i(c);function d(e){const{currentUser:r,isAuthenticated:t}=o();return!t||!r?!1:(Array.isArray(e)?e:[e]).every(n=>u(r.role,n))}const h=({perform:e,fallback:r=null,children:t})=>{const s=d(e);return a.jsx(a.Fragment,{children:s?t:r})};export{y as A,h as C};
