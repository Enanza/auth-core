/**
 * ===========================================================
 * 📁 File: types/global.d.ts
 * -----------------------------------------------------------
 * Purpose:
 *   Central registry for TypeScript declarations of external
 *   NPM packages that do NOT provide their own type definitions.
 *
 * Why this file exists:
 *   - Avoid using `@ts-ignore`
 *   - Prevent TypeScript errors like:
 *       "Could not find a declaration file for module 'xyz'"
 *   - Provide minimal typing so imports work safely
 *   - Keep all manual module declarations organized in one place
 *
 * How to use:
 *   - When installing a package without TypeScript types,
 *     declare it here using:
 *
 *       declare module "package-name";
 *
 *   - For packages where you want intellisense (like geoip-lite),
 *     define a full interface.
 *
 * Notes:
 *   This file is automatically included by TypeScript if the folder
 *   is referenced in tsconfig.json → "typeRoots" or "include".
 *
 *   Example import after declaration:
 *       import geoip from "geoip-lite";
 *
 * ===========================================================
 */
// Declarações para módulos sem tipos oficiais

declare module "geoip-lite" {
  export interface Lookup {
    range: [number, number];
    country: string;
    region: string;
    eu: string;
    timezone: string;
    city: string;
    ll: [number, number];
    metro?: number;
    area?: number;
  }

  export function lookup(ip: string): Lookup | null;
  export function pretty(ip: string): string;

  const geoip: {
    lookup: typeof lookup;
    pretty: typeof pretty;
  };

  export default geoip;
}

// Adiciona aqui outros pacotes sem tipos
declare module "amqplib";


// Adiciona aqui outros pacotes sem tipos
// declare module "nome-do-pacote";
// declare module "sms-provider-x";
// declare module "untyped-library-y";