#!/bin/bash
# usage: rec.sh <name> <command...> ; runs in /home/claude/validate/pylens, logs to logs/<name>.log, appends to results.tsv
name=$1; shift; cd /home/claude/validate/pylens
export PATH=/home/claude/validate/bin:$PATH NEXT_TELEMETRY_DISABLED=1
s=$(date +%s); bash -c "$*" > ../logs/$name.log 2>&1; rc=$?; e=$(date +%s)
printf "%s\t%s\t%s\t%ss\t%s\n" "$name" "$rc" "$(date -u +%FT%TZ)" "$((e-s))" "$*" >> ../results.tsv
echo "$name rc=$rc $((e-s))s"
