"use client";
import {
  LayoutDashboard, CalendarDays, Store, Megaphone, MessageSquareText, KeyRound,
  Briefcase, Package, Car, Ruler, Landmark, Building2, Presentation, FileText,
  ListChecks, Bell, ClipboardCheck, FilePenLine, Workflow, UserPlus, Lightbulb,
  BookOpen, Database, History, Instagram, ExternalLink, ChevronsLeft, ChevronsRight,
  X, Menu, Plus, Search, TriangleAlert, Square, Zap, Activity, PencilRuler, LogOut,
  BarChart3, Soup, Info, Clock, Clock4, Images, TicketPercent, PieChart, CalendarClock,
  Coins, Tag, Users, Wine, GlassWater, Beer, TableProperties, Trophy, LayoutGrid, Target, CloudRain, TrendingUp,
  ChevronDown, ChevronRight, ArrowUpRight, ArrowDownRight, ArrowRight, TrendingDown, Download, Printer,
  Sparkles, Flame, CheckCircle2, Sun, CloudSun, Droplets, Snowflake, IdCard, Star, Clock3, Rows3,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

const MAP: Record<string, ComponentType<LucideProps>> = {
  LayoutDashboard, CalendarDays, Store, Megaphone, MessageSquareText, KeyRound,
  Briefcase, Package, Car, Ruler, Landmark, Building2, Presentation, FileText,
  ListChecks, Bell, ClipboardCheck, FilePenLine, Workflow, UserPlus, Lightbulb,
  BookOpen, Database, History, Instagram, ExternalLink, ChevronsLeft, ChevronsRight,
  X, Menu, Plus, Search, TriangleAlert, Square, Zap, Activity, PencilRuler, LogOut,
  BarChart3, Soup, Info, Clock, Clock4, Images, TicketPercent, PieChart, CalendarClock,
  Coins, Tag, Users, Wine, GlassWater, Beer, TableProperties, Trophy, LayoutGrid, Target, CloudRain, TrendingUp,
  ChevronDown, ChevronRight, ArrowUpRight, ArrowDownRight, ArrowRight, TrendingDown, Download, Printer,
  Sparkles, Flame, CheckCircle2, Sun, CloudSun, Droplets, Snowflake, IdCard, Star, Clock3, Rows3,
};

export function Icon({ name, size = 17, strokeWidth = 1.7, ...rest }: { name: string } & LucideProps) {
  const C = MAP[name] ?? Square;
  return <C size={size} strokeWidth={strokeWidth} {...rest} />;
}
