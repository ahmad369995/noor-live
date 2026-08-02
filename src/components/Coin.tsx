export default function Coin({ size = 16 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        background: "radial-gradient(circle at 35% 30%, #fff2b0, #ffcf4d 45%, #ff9e2c)",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.5), 0 1px 2px rgba(0,0,0,.3)",
      }}
    >
      <span style={{ fontSize: size * 0.6, lineHeight: 1 }} className="font-black text-[#7a4b00]">
        ◈
      </span>
    </span>
  );
}
