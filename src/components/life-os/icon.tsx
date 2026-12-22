"use client";

// Only the icons in use are listed, so the rest of the library is not downloaded.
import {
  AlarmClock, Annoyed, ArrowLeft, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning,
  BookHeart, BookOpen, Bookmark, Bot, Box, Calendar, CalendarClock, CalendarDays,
  CalendarRange, Check, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Circle, Coffee,
  Compass, Contact, Delete, Download, Edit, Eye, FileText, Flag, Focus, Folder, FolderKanban,
  FolderPlus, FolderTree, Frown, Goal, GraduationCap, Heart, HeartPulse, Home, Hourglass,
  Inbox, Laugh, Layers, Leaf, Lightbulb, Link, Link2, ListChecks, Loader2, LogOut, Maximize,
  Meh, Menu, Milestone, Minus, Moon, Network, NotebookPen, Palette, Pause, PenLine, Pencil,
  Phone, Pill, Plane, Play, Plus, Repeat, Rocket, RotateCcw, Save, Search, Settings,
  SlidersHorizontal, Smile, Star, StickyNote, Sun, Tag, Tags, Target, Thermometer, Timer,
  Trash2, TrendingUp, Type, Undo, Upload, User, Users, Volume2, VolumeX, Wallet, X, Zap,
  type LucideIcon, type LucideProps,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  AlarmClock, Annoyed, ArrowLeft, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning,
  BookHeart, BookOpen, Bookmark, Bot, Box, Calendar, CalendarClock, CalendarDays,
  CalendarRange, Check, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Circle, Coffee,
  Compass, Contact, Delete, Download, Edit, Eye, FileText, Flag, Focus, Folder, FolderKanban,
  FolderPlus, FolderTree, Frown, Goal, GraduationCap, Heart, HeartPulse, Home, Hourglass,
  Inbox, Laugh, Layers, Leaf, Lightbulb, Link, Link2, ListChecks, Loader2, LogOut, Maximize,
  Meh, Menu, Milestone, Minus, Moon, Network, NotebookPen, Palette, Pause, PenLine, Pencil,
  Phone, Pill, Plane, Play, Plus, Repeat, Rocket, RotateCcw, Save, Search, Settings,
  SlidersHorizontal, Smile, Star, StickyNote, Sun, Tag, Tags, Target, Thermometer, Timer,
  Trash2, TrendingUp, Type, Undo, Upload, User, Users, Volume2, VolumeX, Wallet, X, Zap,
};

/** Icons are chosen by name because projects store theirs in the database. */
export function Icon({ name, className, ...rest }: { name: string } & Omit<LucideProps, "name">) {
  const Glyph = ICONS[name] ?? Circle;
  return <Glyph aria-hidden={rest["aria-label"] ? undefined : true} className={cn("h-4 w-4", className)} {...rest} />;
}
