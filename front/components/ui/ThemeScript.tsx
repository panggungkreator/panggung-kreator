export default function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: "try { document.documentElement.classList.toggle('dark', localStorage.getItem('theme') === 'dark'); } catch {}",
      }}
    />
  );
}
