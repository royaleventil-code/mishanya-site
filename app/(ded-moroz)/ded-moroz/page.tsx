import { greetingOrderPath } from "@/data/new-year";
import { GreetingAttribution } from "@/components/ded-moroz/GreetingAttribution";

export default function Page() {
  return <>
    <GreetingAttribution redirectTo={greetingOrderPath} />
    <noscript><meta httpEquiv="refresh" content={`0;url=${greetingOrderPath}`} /></noscript>
    <a href={greetingOrderPath}>Перейти к видеопоздравлению от Деда Мороза</a>
  </>;
}
