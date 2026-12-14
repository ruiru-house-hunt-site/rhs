# Serves the static Ruiru House Hunt site with nginx
FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css app.js firebase-config.js favicon.svg logo.svg /usr/share/nginx/html/
COPY img /usr/share/nginx/html/img
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/ >/dev/null || exit 1
