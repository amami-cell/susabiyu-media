"use client";
import {
  LayoutDashboard, CalendarDays, Store, Megaphone, MessageSquareText, KeyRound,
  Briefcase, Package, Car, Ruler, Landmark, Building2, Presentation, FileText,
  ListChecks, Bell, ClipboardCheck, FilePenLine, Workflow, UserPlus, Lightbulb,
  BookOpen, Database, History, Instagram, ExternalLink, ChevronsLeft, ChevronsRight,
  X, Menu, Plus, Search, TriangleAlert, Square, Zap, Activity, PencilRuler, LogOut,
  BarChart3, Scale, Ticket, Target, Download, Printer, ClipboardList,
  ChevronDown, ChevronRight, ArrowLeft, SplitSquareHorizontal, Maximize2, CalendarClock, PieChart, Gauge, TrendingUp, Clock, Grid3x3, ScatterChart, Star, Coins, Beer,
  Wand2, RotateCcw, Calculator, SlidersHorizontal, FileBarChart, Flag,
  Scissors, Rocket, Sparkles, Users, UsersRound, Network, Wallet, Gem,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

const MAP: Record<string, ComponentType<LucideProps>> = {
  LayoutDashboard, CalendarDays, Store, Megaphone, MessageSquareText, KeyRound,
  Briefcase, Package, Car, Ruler, Landmark, Building2, Presentation, FileText,
  ListChecks, Bell, ClipboardCheck, FilePenLine, Workflow, UserPlus, Lightbulb,
  BookOpen, Database, History, Instagram, ExternalLink, ChevronsLeft, ChevronsRight,
  X, Menu, Plus, Search, TriangleAlert, Square, Zap, Activity, PencilRuler, LogOut,
  BarChart3, Scale, Ticket, Target, Download, Printer, ClipboardList,
  ChevronDown, ChevronRight, ArrowLeft, SplitSquareHorizontal, Maximize2, CalendarClock, PieChart, Gauge, TrendingUp, Clock, Grid3x3, ScatterChart, Star, Coins, Beer,
  Wand2, RotateCcw, Calculator, SlidersHorizontal, FileBarChart, Flag,
  Scissors, Rocket, Sparkles, Users, UsersRound, Network, Wallet, Gem,
};

export function Icon({ name, size = 17, strokeWidth = 1.7, ...rest }: { name: string } & LucideProps) {
  const C = MAP[name] ?? Square;
  // アイコンは常にテキストラベルや aria-label 付きボタンに付随する装飾。
  // 既定で支援技術から隠す（rest を後置するため呼び出し側で上書き可能）。
  return <C size={size} strokeWidth={strokeWidth} aria-hidden="true" focusable={false} {...rest} />;
}
