import Image from "@/components/optimized-image"

type Props = {
  brand: string
  name: string
  image: string
}

export function MousepadImageGallery({ brand, name, image }: Props) {
  if (!image) {
    return null
  }

  return (
    <div className="relative min-h-[360px] min-w-0 overflow-hidden rounded-xl soft-panel lg:min-h-[500px]">
      <Image
        src={image}
        alt={`${brand} ${name}`}
        fill
        sizes="(max-width: 1024px) 100vw, 52vw"
        className="object-contain p-4 md:p-6"
        preload
      />
    </div>
  )
}
