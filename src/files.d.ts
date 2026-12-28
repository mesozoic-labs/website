/** The build copies an imported font and puts its address in the place of the import. */
declare module '*.woff2' {
  const address: string;
  export default address;
}
