import { ItemStack, Player } from "@minecraft/server";
export function onConsume(user: Player, item: ItemStack): void {
    const itemName = item.typeId;
    if (itemName === 'ptd:wardzilla_heart') {
        user.addEffect('absorption', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('regeneration', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('resistance', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('strength', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('fire_resistance', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('water_breathing', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('night_vision', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('health_boost', 99999, { amplifier: 3, showParticles: false });
        user.addEffect('jump_boost', 99999, { amplifier: 1, showParticles: false });
        user.addEffect('speed', 99999, { amplifier: 2, showParticles: false });
        user.addEffect('saturation', 99999, { amplifier: 3, showParticles: false });
    }
    return;
}
