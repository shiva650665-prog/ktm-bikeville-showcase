export default {
  devIndicators: false,
  // films, pictures and models never change under the same name: raise ?v= in the code when they are made again
  headers: async () => [{ source: '/:dir(film|bikes|models|photos|video|fonts)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] }],
};
