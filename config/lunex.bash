# LUNEX TERMINAL - DARK PREMIUM

LUNEX_CYAN='\[\033[38;5;45m\]'
LUNEX_GREEN='\[\033[38;5;82m\]'
LUNEX_GRAY='\[\033[38;5;245m\]'
LUNEX_RESET='\[\033[0m\]'

export PS1="${LUNEX_GREEN}lunex${LUNEX_GRAY}@${LUNEX_CYAN}android${LUNEX_GRAY}:${LUNEX_RESET}\w ${LUNEX_GREEN}❯ ${LUNEX_RESET}"

alias ll='ls -lah'
alias cls='clear'
alias update='pkg update && pkg upgrade'
alias lsys='lunex info'

export EDITOR=nano
export TERMUX_LUNEX=1
