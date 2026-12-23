// The only place with the address of the heavy files (see manifest.js: about 300 MB in 15 files, none over 60 MB). A folder of this site, or a public repository of models, for example
// 'https://huggingface.co/NAME/REPOSITORY/resolve/COMMIT/' (any host that allows requests from other sites), or '/breakingset-reader/' when it is a second repository of the same GitHub Pages site.
// With a slash at the end.
export const FILES_AT = new URL('./files/', import.meta.url).href;
