import React from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { styles } from './ui'

export function Button({ label, children, onPress, selected, style, accessibilityLabel, role = 'button' }) {
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, style, selected && styles.selected, pressed && styles.pressed]}>
      {children ?? <Text style={styles.label}>{label}</Text>}
    </Pressable>
  )
}

export function Panel({ title, children }) {
  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
      {children}
    </View>
  )
}

export function Sheet({ title, close, children }) {
  return (
    <Modal animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.modal} accessibilityViewIsModal>
        <View style={[styles.header, styles.row]}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Button label="Done" onPress={close} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

export function NumberField({ label, value, change, whole = false }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} value={value}
        inputMode={whole ? 'numeric' : 'decimal'} onChangeText={text => change(text.replace(',', '.'))} />
    </View>
  )
}

export function Stat({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.text, { flex: 1 }]}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}
