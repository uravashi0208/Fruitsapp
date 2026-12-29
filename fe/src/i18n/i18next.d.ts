import 'i18next';

// t() always returns a string (we set returnNull:false at runtime too).
declare module 'i18next' {
  interface CustomTypeOptions {
    returnNull: false;
  }
}
