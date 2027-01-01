/** The build copies imported assets and puts their addresses in place of the imports. */
declare module '*.woff2' {
  const address: string;
  export default address;
}

declare module '*.gif' {
  const address: string;
  export default address;
}
