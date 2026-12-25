import os
import glob
import re

# Paths to process
frontend_dir = "/Users/mac/Desktop/prjct/ytb/personal-finance-dashboard/frontend"
tsx_files = glob.glob(f"{frontend_dir}/**/*.tsx", recursive=True)
css_files = glob.glob(f"{frontend_dir}/**/*.css", recursive=True)

# Replacements mapping to achieve the Indigo/Slate Fintech theme
# This mapping reverts the beige/warm theme and applies the requested Indigo one.
replacements = {
    # Reverting Beige/Warm Theme
    "bg-[#fdfaf6]": "bg-white",
    "bg-[#f4efe6]": "bg-slate-50",
    "stone-": "slate-",
    "text-stone-": "text-slate-",
    "border-stone-": "border-slate-",
    "ring-stone-": "ring-slate-",
    "divide-stone-": "divide-slate-",
    "orange-": "indigo-",
    "from-orange-": "from-indigo-",
    "via-amber-": "via-purple-",
    "to-orange-": "to-indigo-",
    
    # Ensuring consistency with requested Slate/Indigo palette
    "bg-gray-50": "bg-slate-50",
    "bg-gray-100": "bg-slate-100",
    "bg-gray-200": "bg-slate-200",
    "bg-gray-800": "bg-slate-800",
    "bg-gray-900": "bg-slate-900",
    
    "text-gray-": "text-slate-",
    "border-gray-": "border-slate-",
    
    # Specific Card and Sidebar backgrounds for Dark Mode as requested
    "dark:bg-slate-800": "dark:bg-[#1E293B]", # Card background
    "dark:bg-slate-900": "dark:bg-[#0F172A]", # Main background
}

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
        
    original = content
    for old, new in replacements.items():
        content = content.replace(old, new)
        
    if filepath.endswith('globals.css'):
        # Apply precise hex codes from request
        content = re.sub(r'--background: #[0-9a-fA-F]+;', '--background: #F8FAFC;', content, count=1) # Light bg
        content = re.sub(r'--foreground: #[0-9a-fA-F]+;', '--foreground: #0F172A;', content, count=1) # Light fg
        
        # Dark mode overrides
        dark_section = re.search(r':root\.dark\s*\{([^}]+)\}', content)
        if dark_section:
            original_dark = dark_section.group(0)
            new_dark = ":root.dark {\n  --background: #0F172A;\n  --foreground: #F8FAFC;\n}"
            content = content.replace(original_dark, new_dark)
    
    if original != content:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"Updated {filepath}")

for filepath in tsx_files + css_files:
    if "node_modules" in filepath:
        continue
    process_file(filepath)

print("Fintech UI theme migration complete!")
