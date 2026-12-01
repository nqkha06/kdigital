import type { LucideIcon } from "lucide-react";
import {
  Archive, BadgeCheck, Book, BookOpen, Bookmark, Briefcase, Camera, Contrast, Copy, Crop, Diff, Eraser, Eye, FileCode, FileInput,
  FileOutput, FilePen, FilePlus, FileText, FileX, Files, FormInput, Globe, Grid2x2, Grid3x3, Highlighter, Image, ImageDown, ImageMinus,
  ImagePlus, Images, Info, KeyRound, Layers, LayoutGrid, ListOrdered, Lock, LockOpen, Mail, Maximize, Merge, Minimize2, PenLine,
  Presentation, Printer, QrCode, Receipt, Repeat, RotateCw, Scaling, ScanLine, ScanText, Search, Sheet, ShieldCheck, Signature, Split,
  SquareSplitHorizontal, SquareStack, Stamp, SunMoon, TextCursorInput, Trash2, Type, Wrench, Zap,
} from "lucide-react";

const map: Record<string, LucideIcon> = {
  merge: Merge, split: Split, minimize: Minimize2, pen: PenLine, signature: Signature, "file-plus": FilePlus, repeat: Repeat,
  "image-plus": ImagePlus, images: Images, type: Type, camera: Camera, scan: ScanLine, globe: Globe, "layout-grid": LayoutGrid,
  mail: Mail, "form-input": FormInput, briefcase: Briefcase, "qr-code": QrCode, receipt: Receipt, highlighter: Highlighter,
  "text-cursor-input": TextCursorInput, stamp: Stamp, "list-ordered": ListOrdered, layers: Layers, crop: Crop, scaling: Scaling,
  "file-pen": FilePen, info: Info, files: Files, grid: Grid2x2, trash: Trash2, "file-output": FileOutput, rotate: RotateCw,
  printer: Printer, "book-open": BookOpen, maximize: Maximize, "split-square": SquareSplitHorizontal, bookmark: Bookmark,
  "image-down": ImageDown, copy: Copy, contrast: Contrast, "sun-moon": SunMoon, zap: Zap, "scan-text": ScanText, wrench: Wrench,
  "grid-3x3": Grid3x3, "square-stack": SquareStack, archive: Archive, lock: Lock, unlock: LockOpen, eraser: Eraser, "file-x": FileX,
  key: KeyRound, eye: Eye, diff: Diff, search: Search, "badge-check": BadgeCheck, "shield-check": ShieldCheck, "file-input": FileInput,
  "file-text": FileText, presentation: Presentation, sheet: Sheet, "file-code": FileCode, book: Book, "image-minus": ImageMinus, image: Image,
};

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const Icon = map[name] ?? FileText;
  return <Icon className={className} aria-hidden />;
}
